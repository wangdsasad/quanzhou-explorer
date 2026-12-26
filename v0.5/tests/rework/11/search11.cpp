#include <algorithm>
#include <vector>
#include <queue>
#include <cmath>
// Multi-source A* on a 4-connected dry component with corner-safe diagonal moves.
extern "C" __declspec(dllexport) int route11(int W,int H,const unsigned char* grid,const float* heuristic,
 const int* tips,int N,int* output){
 struct Visit {float score;float cost;int k;bool operator<(const Visit& b)const{return score>b.score;}};
 std::priority_queue<Visit> q;
 std::vector<int> prev(W*H,-2);
 std::vector<float> dist(W*H,1e30f);
 for(int i=0;i<N;++i){int k=tips[i];dist[k]=0;prev[k]=-1;q.push({heuristic[k]*1.10f,0,k});}
 const int d[]={1,-1,W,-W,W+1,W-1,1-W,-W-1};
 while(!q.empty()){
  Visit t=q.top();q.pop();const int k=t.k;
  if(t.cost>dist[k])continue;
  if(heuristic[k]==0){int n=0;for(int j=k;j!=-1;j=prev[j])output[n++]=j;return n;}
  for(int i=0;i<8;++i){
   int j=k+d[i];if(!grid[j])continue;
   if(i>3&&(!grid[k+(i<6?W:-W)]||!grid[k+(i%2?-1:1)]))continue;
   float c=dist[k]+(i<4?1.f:1.41421356f);
   if(c<dist[j]){dist[j]=c;prev[j]=k;q.push({c+heuristic[j]*1.10f,c,j});}
  }
 }
 return 0;
}
